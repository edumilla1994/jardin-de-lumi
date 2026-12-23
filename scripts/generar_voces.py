#!/usr/bin/env python3
"""Genera las narraciones del Jardín de Lumi con Edge TTS (voces neuronales de Microsoft).

Voz por defecto: es-PE-CamilaNeural (femenina, español de Perú, natural).
Los MP3 quedan en public/audio/voz/ y se despliegan como archivos estáticos:
la tablet no necesita internet ni voces del sistema para escucharlos.

Uso:
  python scripts/generar_voces.py
  python scripts/generar_voces.py --voz es-MX-DaliaNeural --rate=-4%
  python scripts/generar_voces.py --solo turnos_intro turnos_fin
  python scripts/generar_voces.py --listar-voces

Requiere: pip install edge-tts  (solo para regenerar; el build no lo necesita).
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GUIONES = Path(__file__).resolve().parent / "voz_guiones.json"
SALIDA = ROOT / "public" / "audio" / "voz"
VOZ_DEFECTO = "es-PE-CamilaNeural"
RATE_DEFECTO = "-4%"


async def generar_uno(sem: asyncio.Semaphore, edge_tts, clave: str, texto: str, voz: str, rate: str, pitch: str):
    destino = SALIDA / f"{clave}.mp3"
    tmp = destino.with_suffix(".mp3.tmp")
    async with sem:
        for intento in range(1, 4):
            try:
                comunicador = edge_tts.Communicate(texto, voice=voz, rate=rate, pitch=pitch)
                await comunicador.save(str(tmp))
                tmp.replace(destino)
                return clave, destino.stat().st_size
            except Exception as exc:  # reintentos por cortes de red
                if intento == 3:
                    raise RuntimeError(f"Fallo generando {clave!r}: {exc}") from exc
                await asyncio.sleep(1.5 * intento)
    raise RuntimeError(f"No se pudo generar {clave!r}")


async def generar_todo(claves: dict[str, str], voz: str, rate: str, pitch: str, concurrencia: int = 4):
    try:
        import edge_tts
    except ImportError:
        print("Falta edge-tts. Instala con: python -m pip install edge-tts", file=sys.stderr)
        sys.exit(2)
    SALIDA.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(concurrencia)
    tareas = [
        asyncio.create_task(generar_uno(sem, edge_tts, clave, texto, voz, rate, pitch))
        for clave, texto in claves.items()
    ]
    resultados = await asyncio.gather(*tareas)
    total = sum(tam for _, tam in resultados)
    print(f"Voz: {voz} | rate: {rate} | pitch: {pitch}")
    print(f"Generados {len(resultados)} audios en {SALIDA} ({total / 1024:.1f} KB)")
    return resultados


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--voz", default=VOZ_DEFECTO, help="Voz Edge TTS (por defecto es-PE-CamilaNeural)")
    parser.add_argument("--rate", default=RATE_DEFECTO, help="Velocidad, p. ej. -4%% o +0%%")
    parser.add_argument("--pitch", default="+0Hz", help="Tono, p. ej. +0Hz")
    parser.add_argument("--solo", nargs="*", default=None, help="Generar solo estas claves")
    parser.add_argument("--listar-voces", action="store_true", help="Listar voces femeninas en español y salir")
    args = parser.parse_args()

    if args.listar_voces:
        import edge_tts

        voces = asyncio.run(edge_tts.list_voices())
        for v in sorted(voces, key=lambda x: x["ShortName"]):
            if v["ShortName"].startswith("es-") and v.get("Gender") == "Female":
                print(f"{v['ShortName']:28s} {v.get('FriendlyName', '')}")
        return 0

    guiones: dict[str, str] = json.loads(GUIONES.read_text(encoding="utf-8"))
    if args.solo:
        faltan = [c for c in args.solo if c not in guiones]
        if faltan:
            print(f"Claves desconocidas: {faltan}", file=sys.stderr)
            return 2
        guiones = {c: guiones[c] for c in args.solo}

    asyncio.run(generar_todo(guiones, args.voz, args.rate, args.pitch))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
