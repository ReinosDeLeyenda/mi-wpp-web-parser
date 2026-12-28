(function () {
  const EXTRA_EN = {
    "Ordenar: Nombre (A → Z)": "Sort: Name (A → Z)",
    "Tamaño: Mayor a menor": "Size: Largest first",
    "Tamaño: Menor a mayor": "Size: Smallest first",
    "📥 Exportar Build (por Opcode) ▾": "📥 Export Build (by Opcode) ▾",
    "5 ejemplos por opcode (.txt)": "5 examples per opcode (.txt)",
    "10 ejemplos por opcode (.txt)": "10 examples per opcode (.txt)",
    "25 ejemplos por opcode (.txt)": "25 examples per opcode (.txt)",
    "📥 Exportar Opcode ▾": "📥 Export Opcode ▾",
    "5 ejemplos (.txt)": "5 examples (.txt)",
    "10 ejemplos (.txt)": "10 examples (.txt)",
    "25 ejemplos (.txt)": "25 examples (.txt)",
    "⏳ Generando ({count}/op)...": "⏳ Generating ({count}/op)...",
    "Selecciona primero un opcode de la lista de la izquierda.": "Select an opcode from the list on the left first.",
    "⏳ AI Guess: Analizando paquete ({opcode})...": "⏳ AI Guess: Analyzing packet ({opcode})...",
    "⏳ AI Guess: Extrayendo bytes crudos del sniff para {opcode}...": "⏳ AI Guess: Extracting raw sniff bytes for {opcode}...",
    "Parsear Seleccionados": "Parse Selected",
    "Parsear Seleccionados ({count})": "Parse Selected ({count})",
    "Configuracion guardada": "Settings saved",
    "Error cargando configuracion: ": "Error loading settings: ",
    "Esta carpeta no contiene subdirectorios ni sniffs/comprimidos.": "This folder contains no subdirectories or sniffs/archives.",
    "Subdirectorios ({count})": "Subdirectories ({count})",
    "Sniffs y Comprimidos ({count})": "Sniffs & Archives ({count})",
    "Re-importar": "Re-import",
    "Parsear": "Parse",
    "Eliminar": "Delete",
    "Subir nivel": "Up one level",
    "Ubicacion:": "Location:",
    "Sniffs disponibles": "Available Sniffs",
        "Cargando directorio...": "Loading directory...",
    "Cargando estadisticas...": "Loading statistics...",
    "Cargando sniffs dañados...": "Loading damaged sniffs...",
    "Cargando archivos...": "Loading files...",
    "Cargando...": "Loading...",
    "• Comprimidos con .7z se conservan en su formato original": "• Archives in .7z format are kept as-is",
    "• Comprimidos con .zip / .rar / .gz se extraen y recomprimen a .7z": "• Archives in .zip / .rar / .gz are extracted and recompressed to .7z",
    "• Archivos .pkt, .txt, .awps o .sqlite sueltos se comprimen automáticamente a .7z": "• Standalone .pkt, .txt, .awps or .sqlite files are automatically compressed to .7z",
    "Acepta .pkt, .txt (parseado por WPP), .awps, .sqlite, .7z, .zip, .gz, .rar • Mínimo 100 paquetes • Rechaza SQL, imágenes, vídeos y links": "Accepts .pkt, .txt (WPP parsed), .awps, .sqlite, .7z, .zip, .gz, .rar • Minimum 100 packets • Rejects SQL, images, videos and links",
    "Error cargando estadisticas: ": "Error loading statistics: ",
    "WoW Packet Parser — Visor Web": "WoW Packet Parser — Web Viewer",
    "¿Qué deseas hacer hoy?": "What would you like to do today?",
    "Buscar Sniffs": "Search Sniffs",
    "Subir Sniffs": "Upload Sniffs",
    "Herramientas": "Tools",
    "Programas": "Programs"
  };

  const EXTRA_FR = {
    "Ordenar: Nombre (A → Z)": "Trier : Nom (A → Z)",
    "Tamaño: Mayor a menor": "Taille : Plus grand au plus petit",
    "Tamaño: Menor a mayor": "Taille : Plus petit au plus grand",
    "📥 Exportar Build (por Opcode) ▾": "📥 Exporter Build (par Opcode) ▾",
    "5 ejemplos por opcode (.txt)": "5 exemples par opcode (.txt)",
    "10 ejemplos por opcode (.txt)": "10 exemples par opcode (.txt)",
    "25 ejemplos por opcode (.txt)": "25 exemples par opcode (.txt)",
    "📥 Exportar Opcode ▾": "📥 Exporter Opcode ▾",
    "5 ejemplos (.txt)": "5 exemples (.txt)",
    "10 ejemplos (.txt)": "10 exemples (.txt)",
    "25 ejemplos (.txt)": "25 exemples (.txt)",
    "⏳ Generando ({count}/op)...": "⏳ Génération ({count}/op)...",
    "Selecciona primero un opcode de la lista de la izquierda.": "Sélectionnez d'abord un opcode dans la liste de gauche.",
    "⏳ AI Guess: Analizando paquete ({opcode})...": "⏳ AI Guess : Analyse du paquet ({opcode})...",
    "⏳ AI Guess: Extrayendo bytes crudos del sniff para {opcode}...": "⏳ AI Guess : Extraction des octets bruts du sniff pour {opcode}...",
    "Parsear Seleccionados": "Analyser la sélection",
    "Parsear Seleccionados ({count})": "Analyser la sélection ({count})",
    "Configuracion guardada": "Configuration enregistrée",
    "Error cargando configuracion: ": "Erreur lors du chargement de la configuration : ",
    "Esta carpeta no contiene subdirectorios ni sniffs/comprimidos.": "Ce dossier ne contient aucun sous-dossier ni sniff/archive.",
    "Subdirectorios ({count})": "Sous-dossiers ({count})",
    "Sniffs y Comprimidos ({count})": "Sniffs et Archives ({count})",
    "Re-importar": "Réimporter",
    "Parsear": "Analyser",
    "Eliminar": "Supprimer",
    "Subir nivel": "Niveau supérieur",
    "Ubicacion:": "Emplacement :",
    "Sniffs disponibles": "Sniffs disponibles",
        "Cargando directorio...": "Chargement du répertoire...",
    "Cargando estadisticas...": "Chargement des statistiques...",
    "Cargando sniffs dañados...": "Chargement des sniffs endommagés...",
    "Cargando archivos...": "Chargement des fichiers...",
    "Cargando...": "Chargement...",
    "• Comprimidos con .7z se conservan en su formato original": "• Les archives au format .7z sont conservées telles quelles",
    "• Comprimidos con .zip / .rar / .gz se extraen y recomprimen a .7z": "• Les archives .zip / .rar / .gz sont extraites et recompressées en .7z",
    "• Archivos .pkt, .txt, .awps o .sqlite sueltos se comprimen automáticamente a .7z": "• Les fichiers .pkt, .txt, .awps ou .sqlite seuls sont automatiquement compressés en .7z",
    "Acepta .pkt, .txt (parseado por WPP), .awps, .sqlite, .7z, .zip, .gz, .rar • Mínimo 100 paquetes • Rechaza SQL, imágenes, vídeos y links": "Accepte .pkt, .txt (analysé par WPP), .awps, .sqlite, .7z, .zip, .gz, .rar • Minimum 100 paquets • Rejette SQL, images, vidéos et liens",
    "Error cargando estadisticas: ": "Erreur lors du chargement des statistiques : ",
    "WoW Packet Parser — Visor Web": "WoW Packet Parser — Visionneuse Web",
    "¿Qué deseas hacer hoy?": "Que souhaitez-vous faire aujourd'hui ?",
    "Buscar Sniffs": "Rechercher des Sniffs",
    "Subir Sniffs": "Envoyer des Sniffs",
    "Herramientas": "Outils",
    "Programas": "Programmes"
  };

  function injectExtraDicts() {
    if (!window.WPP_I18N || !window.WPP_I18N.dict) return;
    window.WPP_I18N.dict.en = Object.assign(window.WPP_I18N.dict.en || {}, EXTRA_EN);
    window.WPP_I18N.dict.fr = Object.assign(window.WPP_I18N.dict.fr || {}, EXTRA_FR);
  }

  window._t = function (key, vars) {
    injectExtraDicts();
    let out = (window.WPP_I18N && typeof window.WPP_I18N.t === "function")
      ? window.WPP_I18N.t(key)
      : key;
    if (vars && typeof vars === "object") {
      Object.keys(vars).forEach(k => {
        out = out.split("{" + k + "}").join(String(vars[k]));
      });
    }
    return out;
  };

  function syncAllNow() {
    injectExtraDicts();
    const saved = localStorage.getItem("wpp_lang") || "es";
    if (window.WPP_I18N && typeof window.WPP_I18N.setLang === "function") {
      window.WPP_I18N.setLang(saved);
    }
  }

  injectExtraDicts();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncAllNow);
  } else {
    syncAllNow();
  }
  setTimeout(syncAllNow, 120);
  setTimeout(syncAllNow, 450);
})();
