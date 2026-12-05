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
ANDROID_NS = "http://schemas.android.com/apk/res.android"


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


def insert_before(text, marker, new_block):
    """Inserta new_block justo antes de la primera aparicion de marker."""
    idx = text.find(marker)
    if idx == -1:
        return text, False
    return text[:idx] + new_block + "\n" + text[idx:], True


# --- Bloques para Groovy (.gradle) ------------------------------------------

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


# --- Bloques para Kotlin DSL (.kts) -----------------------------------------

KEYSTORE_LOAD_KTS = '''val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file("app/key.properties")
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(FileInputStream(keystorePropertiesFile))
}

'''

SIGNING_KTS = '''    signingConfigs {
        create("release") {
            keyAlias = keystoreProperties.getProperty("keyAlias")
            keyPassword = keystoreProperties.getProperty("keyPassword")
            storeFile = keystoreProperties.getProperty("storeFile")?.let { rootProject.file(it) }
            storePassword = keystoreProperties.getProperty("storePassword")
        }
    }

'''

BUILD_TYPES_KTS = '''    buildTypes {
        getByName("release") {
            signingConfig = signingConfigs.getByName("release")
        }
    }

'''

IMPORTS_KTS = '''import java.util.Properties
import java.io.FileInputStream

'''


def patch_build_file_kts(build_file):
    """Parchea android/app/build.gradle.kts (Kotlin DSL) siguiendo reglas exactas."""
    text = build_file.read_text(encoding="utf-8")

    # applicationId
    text, _ = re.subn(
        r'applicationId\s*=\s*"[^"]*"',
        f'applicationId = "{APPLICATION_ID}"',
        text,
    )

    # compileSdk / targetSdk
    text, _ = re.subn(r'compileSdk\s*=\s*\d+', 'compileSdk = 35', text)
    text, _ = re.subn(r'targetSdk\s*=\s*\d+', 'targetSdk = 35', text)

    # Imports al tope (si no estan ya)
    if 'import java.util.Properties' not in text:
        text = IMPORTS_KTS + text

    # Carga de key.properties justo antes de 'android {'
    text, _ = insert_before(text, 'android {', KEYSTORE_LOAD_KTS)

    # signingConfigs dentro de android {}
    text, replaced = replace_block(text, "signingConfigs", SIGNING_KTS.strip())
    if not replaced:
        # Insertar signingConfigs dentro del bloque android {} antes de buildTypes
        idx = text.find("buildTypes")
        if idx != -1:
            text = text[:idx] + SIGNING_KTS.strip() + "\n" + text[idx:]

    # buildTypes: reemplazar bloque completo o solo la linea signingConfig
    text, replaced = replace_block(text, "buildTypes", BUILD_TYPES_KTS.strip())
    if not replaced:
        # Si Flutter ya generó buildTypes, solo cambiar la linea signingConfig de release
        text = re.sub(
            r'signingConfig\s*=\s*signingConfigs\.getByName\("debug"\)',
            'signingConfig = signingConfigs.getByName("release")',
            text,
        )

    build_file.write_text(text, encoding="utf-8")
    print(f"Parche aplicado a {build_file} (kts=True)")


def patch_build_file_grv(build_file):
    """Parchea android/app/build.gradle (Groovy)."""
    text = build_file.read_text(encoding="utf-8")

    # applicationId
    text, _ = re.subn(
        r'applicationId\s*"[^"]*"',
        f'applicationId "{APPLICATION_ID}"',
        text,
    )

    # compileSdk / targetSdk
    text, _ = re.subn(r'compileSdk\s*\d+', 'compileSdk 35', text)
    text, _ = re.subn(r'targetSdk\s*\d+', 'targetSdk 35', text)

    # signingConfigs
    text, replaced = replace_block(text, "signingConfigs", SIGNING_GRV.strip())
    if not replaced:
        idx = text.find("buildTypes")
        if idx != -1:
            text = text[:idx] + SIGNING_GRV.strip() + "\n" + text[idx:]

    # buildTypes
    text, replaced = replace_block(text, "buildTypes", BUILD_TYPES_GRV.strip())
    if not replaced:
        text = text.rstrip() + "\n\n" + BUILD_TYPES_GRV.strip()

    build_file.write_text(text, encoding="utf-8")
    print(f"Parche aplicado a {build_file} (kts=False)")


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

    # Asegurar Android Embedding v2 (obligatorio para Play Store)
    embedding_exists = any(
        m.get(f"{{{ANDROID_NS}}}name") == "flutterEmbedding"
        for m in app_node.findall("meta-data")
    )
    if not embedding_exists:
        ET.SubElement(
            app_node,
            "meta-data",
            {
                f"{{{ANDROID_NS}}}name": "flutterEmbedding",
                f"{{{ANDROID_NS}}}value": "2",
            },
        )

    tree.write(str(MANIFEST), encoding="utf-8", xml_declaration=True)
    ET.parse(str(MANIFEST))  # valida XML bien formado
    print("AndroidManifest.xml actualizado y validado")


def main():
    build_file = BUILD_KTS if BUILD_KTS.exists() else BUILD_GRV
    is_kts = build_file == BUILD_KTS
    if is_kts:
        patch_build_file_kts(build_file)
    else:
        patch_build_file_grv(build_file)
    patch_manifest()


if __name__ == "__main__":
    main()
