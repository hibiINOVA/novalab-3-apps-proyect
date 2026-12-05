#!/usr/bin/env python3
"""Parche quirurgico de los archivos Android generados por Flutter para NOVALAB Produccion.

No reemplaza los archivos completos generados por `flutter create`. Solo ajusta:
  * applicationId y namespace -> com.novalab.produccion
  * compileSdk y targetSdk -> 35 (requisito Google Play API 35 / Android 15)
  * signingConfigs release (lee android/app/key.properties)
  * buildTypes release usa signingConfigs.release
  * AndroidManifest.xml: android:label y permiso INTERNET (via ElementTree, XML valido)
"""
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

APP_DIR = Path("android/app")
BUILD_KTS = APP_DIR / "build.gradle.kts"
BUILD_GRV = APP_DIR / "build.gradle"
MANIFEST = APP_DIR / "src/main" / "AndroidManifest.xml"

APPLICATION_ID = "com.novalab.produccion"
LABEL = "NOVALAB Produccion"
ANDROID_NS = "http://schemas.android.com/apk/res/android"


def find_block_end(text, start_idx, open_char="{", close_char="}"):
    """Devuelve el indice justo despues de la llave de cierre del bloque
    que comienza en start_idx (apuntando a open_char), contando llaves anidadas
    e ignorando llaves dentro de strings."""
    depth = 0
    i = start_idx
    in_str = False
    str_char = ""
    while i < len(text):
        c = text[i]
        if in_str:
            if c == "\\":
                i += 2
                continue
            if c == str_char:
                in_str = False
            i += 1
            continue
        if c == '"' or c == "'":
            in_str = True
            str_char = c
            i += 1
            continue
        if c == open_char:
            depth += 1
        elif c == close_char:
            depth -= 1
            if depth == 0:
                return i + 1
        i += 1
    return -1


def replace_block(text, block_name, new_block):
    """Reemplaza todo el bloque 'block_name { ... }' por new_block."""
    pattern = re.compile(r"\b" + re.escape(block_name) + r"\s*\{")
    m = pattern.search(text)
    if not m:
        return text, False
    start = m.start()
    brace_idx = text.index("{", m.end() - 1)
    end = find_block_end(text, brace_idx)
    if end == -1:
        return text, False
    return text[:start] + new_block + "\n" + text[end:], True


SIGNING_GRV = '''signingConfigs {
    release {
        def keyPropsFile = new File(rootProject.projectDir, "app/key.properties")
        def keyProps = new Properties()
        if (keyPropsFile.exists()) {
            keyPropsFile.withReader('UTF-8') { reader -> keyProps.load(reader) }
        }
        storeFile = keyProps['storeFile'] ? file(keyProps['storeFile']) : null
        storePassword = keyProps['storePassword']
        keyAlias = keyProps['keyAlias']
        keyPassword = keyProps['keyPassword']
    }
}'''

SIGNING_KTS = '''signingConfigs {
    release {
        val keyPropsFile = rootProject.projectDir.resolve("app/key.properties")
        val keyProps = java.util.Properties()
        if (keyPropsFile.exists()) {
            keyPropsFile.inputStream().use { keyProps.load(it) }
        }
        storeFile = if (keyProps.containsKey("storeFile")) file(keyProps["storeFile"]?.toString()) else null
        storePassword = keyProps["storePassword"]?.toString()
        keyAlias = keyProps["keyAlias"]?.toString()
        keyPassword = keyProps["keyPassword"]?.toString()
    }
}'''

BUILD_TYPES_GRV = '''buildTypes {
    release {
        signingConfig signingConfigs.release
        minifyEnabled false
        proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
    }
    debug {
        signingConfig signingConfigs.debug
    }
}'''

BUILD_TYPES_KTS = '''buildTypes {
    release {
        signingConfig = signingConfigs.release
        minifyEnabled = false
        proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
    }
    debug {
        signingConfig = signingConfigs.debug
    }
}'''


def patch_build_file(build_file, is_kts):
    text = build_file.read_text(encoding="utf-8")

    # applicationId
    if is_kts:
        text, _ = re.subn(
            r'applicationId\s*=\s*"[^"]*"',
            f'applicationId = "{APPLICATION_ID}"',
            text,
        )
    else:
        text, _ = re.subn(
            r'applicationId\s*"[^"]*"',
            f'applicationId "{APPLICATION_ID}"',
            text,
        )

    # compileSdk / targetSdk
    if is_kts:
        text, _ = re.subn(r'compileSdk\s*=\s*\d+', 'compileSdk = 35', text)
        text, _ = re.subn(r'targetSdk\s*=\s*\d+', 'targetSdk = 35', text)
    else:
        text, _ = re.subn(r'compileSdk\s*\d+', 'compileSdk 35', text)
        text, _ = re.subn(r'targetSdk\s*\d+', 'targetSdk 35', text)

    # signingConfigs
    new_signing = SIGNING_KTS if is_kts else SIGNING_GRV
    text, replaced = replace_block(text, "signingConfigs", new_signing)
    if not replaced:
        marker = "buildTypes"
        idx = text.find(marker)
        if idx != -1:
            text = text[:idx] + new_signing + "\n\n" + text[idx:]

    # buildTypes
    new_bt = BUILD_TYPES_KTS if is_kts else BUILD_TYPES_GRV
    text, replaced = replace_block(text, "buildTypes", new_bt)
    if not replaced:
        text = text.rstrip() + "\n\n" + new_bt

    build_file.write_text(text, encoding="utf-8")
    print(f"Parche aplicado a {build_file} (kts={is_kts})")


def patch_manifest():
    ET.register_namespace("android", ANDROID_NS)
    tree = ET.parse(str(MANIFEST))
    root = tree.getroot()

    app_node = root.find("application")
    if app_node is None:
        raise SystemExit("No se encontro el nodo <application> en AndroidManifest.xml")
    app_node.set(f"{{{ANDROID_NS}}}label", LABEL)

    perm_exists = any(
        p.get(f"{{{ANDROID_NS}}}name") == "android.permission.INTERNET"
        for p in root.findall("uses-permission")
    )
    if not perm_exists:
        ET.SubElement(
            root,
            "uses-permission",
            {f"{{{ANDROID_NS}}}name": "android.permission.INTERNET"},
        )

    tree.write(str(MANIFEST), encoding="utf-8", xml_declaration=True)
    # Vuelve a validar que sea un XML bien formado
    ET.parse(str(MANIFEST))
    print("AndroidManifest.xml actualizado y validado")


def main():
    build_file = BUILD_KTS if BUILD_KTS.exists() else BUILD_GRV
    is_kts = build_file == BUILD_KTS
    patch_build_file(build_file, is_kts)
    patch_manifest()


if __name__ == "__main__":
    main()
