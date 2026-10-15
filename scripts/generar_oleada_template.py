#!/usr/bin/env python3
"""Generador y validador interactivo de reportes de oleadas en vivo (oleadaN.json).
Formato: incidente-gsec/oleada/v1 (Evaluación Reto Avanzado Malackathon 2026).
"""

import sys
import json
import argparse
from datetime import datetime, timezone
import subprocess
from pathlib import Path

def generate_oleada_report(
    numero_oleada: int,
    es_ataque: bool,
    resumen: str,
    usuarios: list[str],
    equipos: list[str],
    ips: list[str],
    dominios: list[str],
    evidencias: list[str],
    iocs: list[dict] = None,
    mitre: list[str] = None,
    output_file: str = None
):
    if output_file is None:
        output_file = f"oleada{numero_oleada}.json"

    data = {
        "formato": "incidente-gsec/oleada/v1",
        "equipo": "gsec-incident-response",
        "oleada": numero_oleada,
        "detectado_en": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "es_ataque": es_ataque,
        "resumen": resumen[:1000],
        "entidades": {
            "usuarios": sorted(list(set(usuarios)))[:50],
            "equipos": sorted(list(set(equipos)))[:50],
            "ips": sorted(list(set(ips)))[:50],
            "dominios": sorted(list(set(dominios)))[:50]
        },
        "evidencia": evidencias[:20]
    }

    if iocs:
        data["iocs"] = iocs
    if mitre:
        data["mitre"] = mitre

    target_path = Path(output_file)
    with open(target_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    print(f"[OK] Archivo generado: {target_path}")

    # Validar automáticamente con el script oficial del starter-kit
    validator = Path("starter-kit/validar_respuestas.py")
    if validator.exists():
        print(f"[*] Validando {target_path} contra el esquema oficial...")
        res = subprocess.run([sys.executable, str(validator), str(target_path)], capture_output=True, text=True, errors="replace")
        if res.stdout:
            print(res.stdout)
        if res.returncode != 0:
            print(f"[ERROR] Fallo en la validacion:\n{res.stderr}")
            return False
        print("[EXITO] Validacion 100% OK. Formato conforme al esquema oficial.")
    return True

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generador de reportes de oleada en vivo")
    parser.add_argument("--oleada", type=int, choices=[1, 2, 3], required=True, help="Número de la oleada (1, 2 o 3)")
    parser.add_argument("--ataque", action="store_true", help="Marcar como ataque hostil confirmado")
    parser.add_argument("--resumen", type=str, default="Actividad anómala analizada en telemetría de oleada.", help="Resumen descriptivo")
    parser.add_argument("--usuarios", nargs="*", default=[], help="Lista de usuarios identificados")
    parser.add_argument("--equipos", nargs="*", default=[], help="Lista de equipos afectados")
    parser.add_argument("--ips", nargs="*", default=[], help="Lista de IPs observadas")
    parser.add_argument("--dominios", nargs="*", default=[], help="Lista de dominios observados")
    parser.add_argument("--evidencias", nargs="*", default=["Telemetría de oleada inspeccionada."], help="Evidencias forenses")
    parser.add_argument("--output", type=str, default=None, help="Ruta de salida (por defecto oleadaN.json)")

    args = parser.parse_args()
    generate_oleada_report(
        numero_oleada=args.oleada,
        es_ataque=args.ataque,
        resumen=args.resumen,
        usuarios=args.usuarios,
        equipos=args.equipos,
        ips=args.ips,
        dominios=args.dominios,
        evidencias=args.evidencias,
        output_file=args.output
    )
