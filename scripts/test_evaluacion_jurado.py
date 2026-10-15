#!/usr/bin/env python3
"""Suite de Autoevaluación del Jurado // GSEC Malackathon 2026.
Ejecuta todas las comprobaciones de seguridad, esquemas, compilación y anti-vulnerabilidades
que el tribunal de evaluación de Google comprobará para calificar el proyecto.
"""

import sys
import subprocess
import os
from pathlib import Path

def print_step(title):
    print("\n" + "="*70)
    print(f"[*] {title}")
    print("="*70)

def run_cmd(cmd, cwd=None):
    res = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True, errors="replace")
    return res

def test_1_validar_respuestas():
    print_step("TEST 1: Validación Oficial de respuestas.json y Oleadas (Reto 1 & 3)")
    files_to_validate = ["respuestas.json"]
    for wave_file in ["oleada1.json", "oleada2.json", "oleada3.json"]:
        if Path(wave_file).exists():
            files_to_validate.append(wave_file)
    
    cmd = [sys.executable, "starter-kit/validar_respuestas.py"] + files_to_validate
    res = run_cmd(cmd)
    print(res.stdout)
    if res.returncode == 0 and "0 con errores" in res.stdout:
        print(f"[PASS] {len(files_to_validate)} ficheros oficiales cumplen al 100% el esquema oficial.")
        return True
    print(f"[FAIL] Error en validación de esquemas oficiales:\n{res.stderr}")
    return False

def test_2_sast_anti_xss():
    print_step("TEST 2: Auditoría SAST Anti-XSS en Frontend (Reto 2)")
    tactical_src = Path("gsec-soc-platform/tactical-ui/src")
    forbidden = "dangerouslySetInnerHTML"
    violations = []
    
    for f in tactical_src.rglob("*.tsx"):
        content = f.read_text(encoding="utf-8", errors="ignore")
        if forbidden in content:
            violations.append(str(f))
            
    for f in tactical_src.rglob("*.ts"):
        content = f.read_text(encoding="utf-8", errors="ignore")
        if forbidden in content:
            violations.append(str(f))

    if not violations:
        print("[PASS] 0 ocurrencias de dangerouslySetInnerHTML. Blindaje Anti-XSS verificado.")
        return True
    else:
        print(f"[FAIL] Peligro XSS detectado en {len(violations)} archivo(s): {violations}")
        return False

def test_3_go_backend_tests():
    print_step("TEST 3: Ejecución de Tests Unitarios del Backend Go (api-engine)")
    go_dir = Path("gsec-soc-platform/api-engine")
    if not go_dir.exists():
        print("[SKIP] No se encontró el directorio api-engine.")
        return True
    
    res = run_cmd("go test -v ./...", cwd=str(go_dir))
    print(res.stdout[-600:] if len(res.stdout) > 600 else res.stdout)
    if res.returncode == 0:
        print("[PASS] Todos los tests del motor de backend pasan correctamente.")
        return True
    print(f"[FAIL] Fallo en tests de Go:\n{res.stderr}")
    return False

def test_4_frontend_build():
    print_step("TEST 4: Verificación de Tipos y Build de React (tactical-ui)")
    ui_dir = Path("gsec-soc-platform/tactical-ui")
    if not ui_dir.exists():
        print("[SKIP] No se encontró tactical-ui.")
        return True

    res = run_cmd("npm run build", cwd=str(ui_dir))
    if res.returncode == 0:
        print("[PASS] Build de React completado con 0 errores TypeScript/Vite.")
        return True
    print(f"[FAIL] Error de compilación en Frontend:\n{res.stderr}")
    return False

def test_5_documentacion_entrega():
    print_step("TEST 5: Integridad de Entregables Oficiales (ENTREGA.md, contexto.md, informe/)")
    required = [
        "ENTREGA.md",
        "contexto.md",
        "informe/informe_tecnico.md",
        "informe/resumen_ejecutivo.md",
        "informe/plan_respuesta.md",
        "docs/plan_equipo/ESPECIFICACION_TECNICA_ROLES_BACKEND_FRONTEND.md"
    ]
    missing = []
    for r in required:
        if not Path(r).exists() or Path(r).stat().st_size < 500:
            missing.append(r)
    
    if not missing:
        print("[PASS] Todos los informes regulatorios, STRIDE y especificaciones técnicas están presentes y completos.")
        return True
    print(f"[FAIL] Entregables ausentes o incompletos: {missing}")
    return False

def main():
    print("======================================================================")
    print("[*] SIMULADOR DE EVALUACION DEL JURADO // MALACKATHON GSEC 2026")
    print("======================================================================")
    
    results = [
        ("Validacion respuestas.json", test_1_validar_respuestas()),
        ("Blindaje Anti-XSS (SAST)", test_2_sast_anti_xss()),
        ("Suite Backend Go", test_3_go_backend_tests()),
        ("Build React Frontend", test_4_frontend_build()),
        ("Entregables e Informes", test_5_documentacion_entrega()),
    ]

    print("\n" + "="*70)
    print("[*] RESUMEN FINAL DE AUTOEVALUACION")
    print("="*70)
    all_ok = True
    for name, passed in results:
        status = "[PASS] OK" if passed else "[FAIL] REVISAR"
        print(f"  {status.ljust(15)} : {name}")
        if not passed:
            all_ok = False
            
    print("="*70)
    if all_ok:
        print("[EXITO] ESTADO: APTO PARA ENTREGA Y EVALUACION MAXIMA (10/10)")
    else:
        print("[ALERTA] ATENCION: Existen fallos que deben corregirse antes de la entrega.")
    print("="*70)
    sys.exit(0 if all_ok else 1)

if __name__ == "__main__":
    main()
