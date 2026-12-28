(function () {
  const LANG_META = window.WPP_LANG_META || { es: { label: "ES", name: "Español" } };
  const DICT = window.WPP_DICT || {};

  window.WPP_I18N = {
    langs: LANG_META,
    dict: DICT,
    current: localStorage.getItem("wpp_lang") || "es",
    registerLanguage(code, meta, translations) {
      LANG_META[code] = meta;
      DICT[code] = Object.assign(DICT[code] || {}, translations);
      renderLangSelector();
    },
    t(keyOrText) {
      if (!keyOrText) return "";
      const esTable = DICT.es || {};
      const curTable = DICT[this.current] || {};
      if (this.current === "es") {
        return esTable[keyOrText] || keyOrText;
      }
      if (curTable[keyOrText]) return curTable[keyOrText];
      const baseEs = esTable[keyOrText];
      if (baseEs && curTable[baseEs]) return curTable[baseEs];
      return baseEs || keyOrText;
    },
    setLang(lang) {
      if (!LANG_META[lang]) return;
      this.current = lang;
      localStorage.setItem("wpp_lang", lang);
      document.documentElement.lang = lang;
      applyTranslations(document.documentElement);
      renderLangSelector();
    }
  };

  function translateTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) return;
    if (node._origEs === undefined) node._origEs = raw;

    const base = node._origEs;
    const trimmed = base.trim();
    const lang = window.WPP_I18N.current;

    if (lang === "es") {
      if (node.nodeValue !== base) node.nodeValue = base;
      return;
    }

    const table = DICT[lang] || {};
    const mEmoji = trimmed.match(/^([^\w\s¿¡]+)\s+(.+)$/u);
    let translated = null;

    if (table[trimmed]) {
      translated = table[trimmed];
    } else if (mEmoji && table[mEmoji[2]]) {
      translated = mEmoji[1] + " " + table[mEmoji[2]];
    } else {
      for (const [k, v] of Object.entries(table)) {
        if (k.length >= 8 && trimmed.startsWith(k + " (")) {
          translated = trimmed.replace(k, v);
          break;
        }
      }
    }

    
    if (!translated) {
      if (lang === "en") {
        const replaced = trimmed
          .replace("Ubicacion: Raiz (carpeta principal)", "Location: Root (main folder)")
          .replace(/^Ubicacion:\s*Raiz\s*\\/i, "Location: Root \\")
          .replace(/\(\+(\d+)\s+en comprimidos\)/gi, "(+$1 in archives)").replace(/Build no compatible\s*\((\d+)\s*-\s*requiere actualizaci[oó]n de WPP\)\.?/gi, "Incompatible build ($1 - requires WPP update).").replace(/Desglose de Paquetes Procesados por WPP\s*\(Total:\s*([^)]+)\)/gi, "Breakdown of Packets Processed by WPP (Total: $1)").replace(/Sniffs con paquetes erroneos o sin estructura\s*\(Top\s*(\d+)\)/gi, "Sniffs with erroneous or unstructured packets (Top $1)").replace(/\((\d[\d.,]*)\s+muestras\)/gi, "($1 samples)").replace(/Estadísticas de Paquetes por Sniff\s*\(([^)]+)\s+archivos con paquetes\)/gi, "Packet Statistics per Sniff ($1 files with packets)").replace(/Se encontraron\s+(\d+)\s+sniffs dañados o con error\. Pulsa cualquiera para diagnosticar o reparar\./gi, "Found $1 damaged or failed sniffs. Click any to diagnose or repair.").replace(/Corrupto\s*\/\s*Truncado\s*\(([^)]+)\)/gi, "Corrupt / Truncated ($1)")
          .replace(/Subdirectorios\s*\((\d+)\)/gi, "Subdirectories ($1)")
          .replace(/Sniffs y Comprimidos\s*\((\d+)\)/gi, "Sniffs & Archives ($1)");
        if (replaced !== trimmed) translated = replaced;
      } else if (lang === "fr") {
        const replaced = trimmed
          .replace("Ubicacion: Raiz (carpeta principal)", "Emplacement : Racine (dossier principal)")
          .replace(/^Ubicacion:\s*Raiz\s*\\/i, "Emplacement : Racine \\")
          .replace(/\(\+(\d+)\s+en comprimidos\)/gi, "(+$1 dans les archives)").replace(/Build no compatible\s*\((\d+)\s*-\s*requiere actualizaci[oó]n de WPP\)\.?/gi, "Build non compatible ($1 - nécessite une mise à jour de WPP).").replace(/Desglose de Paquetes Procesados por WPP\s*\(Total:\s*([^)]+)\)/gi, "Détail des Paquets Traités par WPP (Total : $1)").replace(/Sniffs con paquetes erroneos o sin estructura\s*\(Top\s*(\d+)\)/gi, "Sniffs avec paquets erronés ou sans structure (Top $1)").replace(/\((\d[\d.,]*)\s+muestras\)/gi, "($1 échantillons)").replace(/Estadísticas de Paquetes por Sniff\s*\(([^)]+)\s+archivos con paquetes\)/gi, "Statistiques de Paquets par Sniff ($1 fichiers avec paquets)").replace(/Se encontraron\s+(\d+)\s+sniffs dañados o con error\. Pulsa cualquiera para diagnosticar o reparar\./gi, "$1 sniffs endommagés ou en erreur trouvés. Cliquez sur l'un d'eux pour diagnostiquer ou réparer.").replace(/Corrupto\s*\/\s*Truncado\s*\(([^)]+)\)/gi, "Corrompu / Tronqué ($1)")
          .replace(/Subdirectorios\s*\((\d+)\)/gi, "Sous-répertoires ($1)")
          .replace(/Sniffs y Comprimidos\s*\((\d+)\)/gi, "Sniffs et Archives ($1)");
        if (replaced !== trimmed) translated = replaced;
      }
    }

    if (translated) {
      const lead = (base.match(/^\s*/) || [""])[0];
      const trail = (base.match(/\s*$/) || [""])[0];
      const finalStr = lead + translated + trail;
      if (node.nodeValue !== finalStr) node.nodeValue = finalStr;
    }
  }

  function applyTranslations(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "PRE" || tag === "CODE" || tag === "TEXTAREA" || p.closest(".wpp-no-i18n")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let curr;
    while ((curr = walker.nextNode())) translateTextNode(curr);

    root.querySelectorAll("[data-i18n]").forEach(el => {
      const k = el.getAttribute("data-i18n");
      if (k) {
        const val = window.WPP_I18N.t(k);
        if (el.tagName === "TITLE") document.title = val;
        else el.textContent = val;
      }
    });

    root.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const k = el.getAttribute("data-i18n-placeholder");
      if (k) el.placeholder = window.WPP_I18N.t(k);
    });

    root.querySelectorAll("[data-i18n-title]").forEach(el => {
      const k = el.getAttribute("data-i18n-title");
      if (k) el.title = window.WPP_I18N.t(k);
    });

    root.querySelectorAll("input[placeholder], textarea[placeholder]").forEach(el => {
      if (el.hasAttribute("data-i18n-placeholder")) return;
      if (el.dataset.origPh === undefined) el.dataset.origPh = el.placeholder;
      el.placeholder = window.WPP_I18N.t(el.dataset.origPh);
    });
  }

  function renderLangSelector() {
    const allSels = document.querySelectorAll("#wpp-lang-switcher"); allSels.forEach((s, idx) => { if (idx > 0) s.remove(); }); let sel = document.getElementById("wpp-lang-switcher");
    if (!sel) {
      sel = document.createElement("select");
      sel.id = "wpp-lang-switcher";
      sel.title = "Language / Idioma / Langue";
      sel.style.cssText = "background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;font-weight:bold;cursor:pointer;";
      sel.onchange = () => window.WPP_I18N.setLang(sel.value);

      const acctBtn = Array.from(document.querySelectorAll("button")).find(b =>
        b.textContent.includes("Mi Cuenta") || b.textContent.includes("My Account") || b.textContent.includes("Mon Compte")
      );
      if (acctBtn && acctBtn.parentElement) {
        acctBtn.parentElement.insertBefore(sel, acctBtn);
      } else {
        const topbar = document.querySelector(".topbar") || document.body.firstElementChild;
        if (topbar) topbar.appendChild(sel);
      }
    }

    sel.innerHTML = Object.entries(LANG_META)
      .map(([code, meta]) => `<option value="${code}" ${code === window.WPP_I18N.current ? "selected" : ""}>🌐 ${meta.label}</option>`)
      .join("");
  }

  let _obsPaused = false;
  window.addEventListener("DOMContentLoaded", () => {
    renderLangSelector();
    if (window.WPP_I18N.current !== "es") applyTranslations(document.documentElement);
    const obs = new MutationObserver((mutations) => {
      if (_obsPaused || window.WPP_I18N.current === "es") return;
      _obsPaused = true;
      try {
        for (const m of mutations) {
          m.addedNodes.forEach(node => {
            if (node.nodeType === 1) applyTranslations(node);
            else if (node.nodeType === 3) translateTextNode(node);
          });
        }
      } finally {
        _obsPaused = false;
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();

window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "WoW Packet Parser — Subir Sniffs": "WoW Packet Parser — Upload Sniffs",
  "WoW Packet Parser - Subir Sniffs": "WoW Packet Parser - Upload Sniffs",
  "Subir y Validar Sniffs": "Upload & Validate Sniffs",
  "Acepta .pkt, .txt (parseados WPP), .awps, .sqlite, .7z, .zip, .gz, .rar • Mínimo 100 paquetes • Rechaza SQL, imágenes, vídeos y links": "Accepts .pkt, .txt (WPP parsed), .awps, .sqlite, .7z, .zip, .gz, .rar • Minimum 100 packets • Rejects SQL, images, videos & links",
  "Acepta .pkt, .txt (parseados WPP), .awps, .sqlite, .7z, .zip, .gz, .rar | Mínimo 100 paquetes | Rechaza SQL, imágenes y links": "Accepts .pkt, .txt (WPP parsed), .awps, .sqlite, .7z, .zip, .gz, .rar | Minimum 100 packets | Rejects SQL, images & links",
  "Subcarpeta destino opcional (vacío = autodetección automática por Build):": "Optional destination subfolder (empty = automatic detection by Build):",
  "Subcarpeta destino opcional (vacío = autodetección por Build):": "Optional destination subfolder (empty = auto-detect by Build):",
  "Ej: V12\\V12_0_0_67186 (opcional)": "Ex: V12\\V12_0_0_67186 (optional)",
  "Arrastra tus archivos aquí o haz clic para seleccionarlos": "Drag your files here or click to select them",
  "• Comprimidos con": "• Archives with",
  "1 solo sniff": "1 single sniff",
  ": se guardan intactos sin recomprimir": ": saved intact without recompressing",
  "• Comprimidos con": "• Archives with",
  "varios sniffs": "multiple sniffs",
  ": se extraen y comprimen individualmente en .7z": ": extracted and compressed individually into .7z",
  ": se dividen y comprimen individualmente en .7z": ": split and compressed individually into .7z",
  "• Archivos": "• Files",
  "• Sin comprimir:": "• Uncompressed:",
  "sin comprimir": "uncompressed",
  ": se validan y comprimen automáticamente con 7-Zip": ": automatically validated and compressed with 7-Zip",
  "se comprimen automáticamente con 7-Zip": "automatically compressed with 7-Zip",
  "Subiendo y validando archivos...": "Uploading and validating files...",
  "Ir a Buscar": "Go to Search",
  "Volver": "Back",
  "Inicio (Buscar / Subir)": "Home (Search / Upload)"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "WoW Packet Parser — Subir Sniffs": "WoW Packet Parser — Envoyer des Sniffs",
  "WoW Packet Parser - Subir Sniffs": "WoW Packet Parser - Envoyer des Sniffs",
  "Subir y Validar Sniffs": "Envoyer et Valider des Sniffs",
  "Acepta .pkt, .txt (parseados WPP), .awps, .sqlite, .7z, .zip, .gz, .rar • Mínimo 100 paquetes • Rechaza SQL, imágenes, vídeos y links": "Accepte .pkt, .txt (analysés WPP), .awps, .sqlite, .7z, .zip, .gz, .rar • Minimum 100 paquets • Rejette SQL, images, vidéos et liens",
  "Acepta .pkt, .txt (parseados WPP), .awps, .sqlite, .7z, .zip, .gz, .rar | Mínimo 100 paquetes | Rechaza SQL, imágenes y links": "Accepte .pkt, .txt (analysés WPP), .awps, .sqlite, .7z, .zip, .gz, .rar | Minimum 100 paquets | Rejette SQL, images et liens",
  "Subcarpeta destino opcional (vacío = autodetección automática por Build):": "Sous-dossier de destination facultatif (vide = détection automatique par Build) :",
  "Subcarpeta destino opcional (vacío = autodetección por Build):": "Sous-dossier de destination facultatif (vide = détection auto par Build) :",
  "Ej: V12\\V12_0_0_67186 (opcional)": "Ex : V12\\V12_0_0_67186 (facultatif)",
  "Arrastra tus archivos aquí o haz clic para seleccionarlos": "Glissez vos fichiers ici ou cliquez pour les sélectionner",
  "• Comprimidos con": "• Archives avec",
  "1 solo sniff": "1 seul sniff",
  ": se guardan intactos sin recomprimir": " : conservés intacts sans recompression",
  "varios sniffs": "plusieurs sniffs",
  ": se extraen y comprimen individualmente en .7z": " : extraits et compressés individuellement en .7z",
  ": se dividen y comprimen individualmente en .7z": " : divisés et compressés individuellement en .7z",
  "• Archivos": "• Fichiers",
  "• Sin comprimir:": "• Non compressés :",
  "sin comprimir": "non compressés",
  ": se validan y comprimen automáticamente con 7-Zip": " : validés et compressés automatiquement avec 7-Zip",
  "se comprimen automáticamente con 7-Zip": "compressés automatiquement avec 7-Zip",
  "Subiendo y validando archivos...": "Envoi et validation des fichiers...",
  "Ir a Buscar": "Aller à la Recherche",
  "Volver": "Retour",
  "Inicio (Buscar / Subir)": "Accueil (Rechercher / Envoyer)"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Acepta": "Accepts",
  "(parseados WPP),": "(WPP parsed),",
  "• Mínimo 100 paquetes • Rechaza SQL, imágenes, vídeos y links": "• Minimum 100 packets • Rejects SQL, images, videos & links",
  ": se extraen y comprimen individualmente en": ": extracted and compressed individually into",
  ": se validan y comprimen automáticamente con": ": automatically validated and compressed with",
  "• Archivos sin comprimir:": "• Uncompressed files:"
});

window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Acepta": "Accepte",
  "(parseados WPP),": "(analysés WPP),",
  "• Mínimo 100 paquetes • Rechaza SQL, imágenes, vídeos y links": "• Minimum 100 paquets • Rejette SQL, images, vidéos et liens",
  ": se extraen y comprimen individualmente en": " : extraits et compressés individuellement en",
  ": se validan y comprimen automáticamente con": " : validés et compressés automatiquement avec",
  "• Archivos sin comprimir:": "• Fichiers non compressés :"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Todas las expansiones": "All expansions",
  "Todas las Expansiones": "All Expansions",
  "Expansiones": "Expansions",
  "Selecciona una expansión para explorar sus sniffs:": "Select an expansion to explore its sniffs:",
  "Selecciona una expansion para explorar sus sniffs:": "Select an expansion to explore its sniffs:",
  "Buscando en sniffs...": "Searching sniffs...",
  "Extrayendo paquetes del sniff...": "Extracting packets from sniff..."
});

window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Todas las expansiones": "Toutes les extensions",
  "Todas las Expansiones": "Toutes les Extensions",
  "Expansiones": "Extensions",
  "Selecciona una expansión para explorar sus sniffs:": "Sélectionnez une extension pour explorer ses sniffs :",
  "Selecciona una expansion para explorar sus sniffs:": "Sélectionnez une extension pour explorer ses sniffs :",
  "Buscando en sniffs...": "Recherche dans les sniffs...",
  "Extrayendo paquetes del sniff...": "Extraction des paquets du sniff..."
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "None (Texto libre)": "None (Free text)",
  "-- Fin --": "-- End --",
  "ID de Spell (ej. 133)...": "Spell ID (e.g. 133)...",
  "ID de Map (ej. 571)...": "Map ID (e.g. 571)...",
  "ID de LFGDungeon...": "LFGDungeon ID...",
  "ID de Battleground...": "Battleground ID...",
  "Entry de Criatura / NPC...": "Creature / NPC Entry...",
  "Entry de GameObject...": "GameObject Entry...",
  "ID de Item...": "Item ID...",
  "ID de Quest...": "Quest ID...",
  "ID de PageText...": "PageText ID...",
  "ID de NpcText...": "NpcText ID...",
  "ID de Gossip...": "Gossip ID...",
  "ID de Zone...": "Zone ID...",
  "ID de Area...": "Area ID...",
  "ID de Phase...": "Phase ID...",
  "Nombre o GUID de Player...": "Player Name or GUID...",
  "Nombre de Opcode (ej. SMSG_SPELL_GO)...": "Opcode Name (e.g. SMSG_SPELL_GO)...",
  "ID Hex o Numero (ej. 0x01EC)...": "Hex ID or Number (e.g. 0x01EC)..."
});

window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "None (Texto libre)": "None (Texte libre)",
  "-- Fin --": "-- Fin --",
  "ID de Spell (ej. 133)...": "ID de Spell (ex. 133)...",
  "ID de Map (ej. 571)...": "ID de Map (ex. 571)...",
  "ID de LFGDungeon...": "ID de LFGDungeon...",
  "ID de Battleground...": "ID de Battleground...",
  "Entry de Criatura / NPC...": "Entry de Créature / PNJ...",
  "Entry de GameObject...": "Entry de GameObject...",
  "ID de Item...": "ID d'Item...",
  "ID de Quest...": "ID de Quête...",
  "ID de PageText...": "ID de PageText...",
  "ID de NpcText...": "ID de NpcText...",
  "ID de Gossip...": "ID de Gossip...",
  "ID de Zone...": "ID de Zone...",
  "ID de Area...": "ID d'Area...",
  "ID de Phase...": "ID de Phase...",
  "Nombre o GUID de Player...": "Nom ou GUID du Joueur...",
  "Nombre de Opcode (ej. SMSG_SPELL_GO)...": "Nom d'Opcode (ex. SMSG_SPELL_GO)...",
  "ID Hex o Numero (ej. 0x01EC)...": "ID Hex ou Numéro (ex. 0x01EC)..."
});




window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Todo": "All",
  "Subir nivel": "Up one level",
  "Subdirectorios": "Subdirectories",
  "SUBDIRECTORIOS": "SUBDIRECTORIES",
  "Sniffs y Comprimidos": "Sniffs & Archives",
  "SNIFFS Y COMPRIMIDOS": "SNIFFS & ARCHIVES",
  "COMPRIMIDO": "ARCHIVE",
  "Parsear": "Parse",
  "Re-importar": "Re-import",
  "Cargando directorio...": "Loading directory...",
  "Esta carpeta no contiene subdirectorios ni sniffs/comprimidos.": "This folder contains no subdirectories or sniffs/archives."
});

window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Todo": "Tout",
  "Subir nivel": "Niveau supérieur",
  "Subdirectorios": "Sous-répertoires",
  "SUBDIRECTORIOS": "SOUS-RÉPERTOIRES",
  "Sniffs y Comprimidos": "Sniffs et Archives",
  "SNIFFS Y COMPRIMIDOS": "SNIFFS ET ARCHIVES",
  "COMPRIMIDO": "ARCHIVE",
  "Parsear": "Analyser",
  "Re-importar": "Réimporter",
  "Cargando directorio...": "Chargement du répertoire...",
  "Esta carpeta no contiene subdirectorios ni sniffs/comprimidos.": "Ce dossier ne contient aucun sous-répertoire ni sniff/archive."
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Limpiador de Archivos Basura (No-Sniff)": "Junk Files Cleaner (No-Sniff)",
  "Inspecciona y elimina imágenes, cachés WDB, logs y archivos no-sniff.": "Inspect and remove images, WDB caches, logs, and non-sniff files.",
  "Vista Previa del Contenido": "Content Preview",
  "Ver contenido": "View content",
  "Eliminar Todos": "Delete All",
  "Haz clic en cualquier archivo de la izquierda para inspeccionar su contenido antes de borrarlo.": "Click any file on the left to inspect its content before deleting it."
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Limpiador de Archivos Basura (No-Sniff)": "Nettoyeur de Fichiers Inutiles (No-Sniff)",
  "Inspecciona y elimina imágenes, cachés WDB, logs y archivos no-sniff.": "Inspectez et supprimez les images, caches WDB, journaux et fichiers non-sniff.",
  "Vista Previa del Contenido": "Aperçu du Contenu",
  "Ver contenido": "Voir le contenu",
  "Eliminar Todos": "Tout Supprimer",
  "Haz clic en cualquier archivo de la izquierda para inspeccionar su contenido antes de borrarlo.": "Cliquez sur un fichier à gauche pour inspecter son contenu avant de le supprimer."
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Analizar Sniffs": "Analyze Sniffs",
  "Diagnostica, repara o limpia sniffs dañados, corruptos o con error.": "Diagnose, repair, or clean damaged, corrupt, or failed sniffs.",
  "Analizar Sniffs Dañados y con Errores": "Analyze Damaged & Failed Sniffs",
  "Analizar / Reparar": "Analyze / Repair"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Analizar Sniffs": "Analyser les Sniffs",
  "Diagnostica, repara o limpia sniffs dañados, corruptos o con error.": "Diagnostiquez, réparez ou nettoyez les sniffs endommagés, corrompus ou en erreur.",
  "Analizar Sniffs Dañados y con Errores": "Analyser les Sniffs Endommagés et en Erreur",
  "Analizar / Reparar": "Analyser / Réparer"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "0 archivos basura encontrados.": "0 junk files found.",
  "No se encontraron archivos basura en la carpeta de sniffs.": "No junk files were found in the sniffs folder.",
  "Buscando archivos no-sniff en el disco...": "Scanning disk for non-sniff files...",
  "Analizando archivos no-sniff en la carpeta de destino...": "Scanning target folder for non-sniff files..."
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "0 archivos basura encontrados.": "0 fichier inutile trouvé.",
  "No se encontraron archivos basura en la carpeta de sniffs.": "Aucun fichier inutile n'a été trouvé dans le dossier des sniffs.",
  "Buscando archivos no-sniff en el disco...": "Recherche de fichiers non-sniff sur le disque...",
  "Analizando archivos no-sniff en la carpeta de destino...": "Analyse des fichiers non-sniff dans le dossier cible..."
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "CORRUPTO": "CORRUPT",
  "ERROR": "ERROR",
  "Buscando sniffs dañados, corruptos y con errores...": "Scanning for damaged, corrupt, and failed sniffs...",
  "¡Genial! No hay sniffs dañados ni con errores registrados.": "Great! No damaged or failed sniffs were found.",
  "Haz clic en cualquier sniff para abrir el diagnóstico detallado, intentar repararlo o eliminarlo.": "Click any sniff to open detailed diagnostics, attempt repair, or delete it."
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "CORRUPTO": "CORROMPU",
  "ERROR": "ERREUR",
  "Buscando sniffs dañados, corruptos y con errores...": "Recherche des sniffs endommagés, corrompus et en erreur...",
  "¡Genial! No hay sniffs dañados ni con errores registrados.": "Parfait ! Aucun sniff endommagé ou en erreur n'a été trouvé.",
  "Haz clic en cualquier sniff para abrir el diagnóstico detallado, intentar repararlo o eliminarlo.": "Cliquez sur un sniff pour ouvrir le diagnostic détaillé, tenter une réparation ou le supprimer."
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Analizando huellas de paquetes en SQLite...": "Analyzing packet fingerprints in SQLite...",
  "No se encontraron sniffs duplicados.": "No duplicate sniffs were found.",
  "[CONSERVAR]": "[KEEP]",
  "[BORRAR]": "[DELETE]",
  "Original": "Original",
  "Borrado": "Deleted"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Analizando huellas de paquetes en SQLite...": "Analyse des empreintes de paquets dans SQLite...",
  "No se encontraron sniffs duplicados.": "Aucun sniff en double n'a été trouvé.",
  "[CONSERVAR]": "[CONSERVER]",
  "[BORRAR]": "[SUPPRIMER]",
  "Original": "Original",
  "Borrado": "Supprimé"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Disp:": "Avail:",
  "Sniffs Corruptos / Truncados: 0 detectados": "Corrupt / Truncated Sniffs: 0 detected",
  "Sniffs con Timeout: 0 detectados": "Timed-out Sniffs: 0 detected",
  "Medio": "Average",
  "Mediano": "Median",
  "Vacíos (≤ 5 pkts)": "Empty (≤ 5 pkts)"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Disp:": "Disp :",
  "Sniffs Corruptos / Truncados: 0 detectados": "Sniffs Corrompus / Tronqués : 0 détecté",
  "Sniffs con Timeout: 0 detectados": "Sniffs expirés (Timeout) : 0 détecté",
  "Medio": "Moyenne",
  "Mediano": "Médiane",
  "Vacíos (≤ 5 pkts)": "Vides (≤ 5 pkts)"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Exportar Opcodes No Parseados (.txt)": "Export Unparsed Opcodes (.txt)",
  "Exportar Opcodes Adivinados (.html)": "Export Guessed Opcodes (.html)",
  "Correctos:": "Correct:",
  "Con errores:": "With errors:",
  "Ignorados (Skipped):": "Ignored (Skipped):",
  "Sin estructura:": "No structure:",
  "Sin Estructura": "No Structure",
  "Builds con más Skipped, Errores y Sin Estructura": "Builds with most Skipped, Errors & No Structure",
  "Clic en columna para ordenar": "Click column to sort",
  "Errores": "Errors",
  "Errores:": "Errors:"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Exportar Opcodes No Parseados (.txt)": "Exporter les Opcodes Non Analysés (.txt)",
  "Correctos:": "Corrects :",
  "Con errores:": "Avec erreurs :",
  "Ignorados (Skipped):": "Ignorés (Skipped) :",
  "Sin estructura:": "Sans structure :",
  "Sin Estructura": "Sans Structure",
  "Builds con más Skipped, Errores y Sin Estructura": "Builds avec le plus de Skipped, Erreurs et Sans Structure",
  "Clic en columna para ordenar": "Cliquez sur une colonne pour trier",
  "Errores": "Erreurs",
  "Errores:": "Erreurs :"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "+ Añadir Programa": "+ Add Program",
  "+ Añadir Directorio": "+ Add Directory",
  "Crear Nuevo Directorio": "Create New Directory",
  "Opciones del Directorio": "Directory Options",
  "Opciones": "Options",
  "Quitar": "Remove",
  "Quitar directorio": "Remove directory",
  "Abrir directorio →": "Open directory →",
  "← Volver a todos": "← Back to all",
  "Directorio / Carpeta": "Directory / Folder",
  "Editar": "Edit",
  "Borrar": "Delete",
  "Editar Programa": "Edit Program",
  "Añadir Nuevo Programa": "Add New Program",
  "Nombre del programa *": "Program Name *",
  "Categoría / Etiqueta": "Category / Tag",
  "Visibilidad": "Visibility",
  "Usuario (Todos)": "User (Everyone)",
  "Administrador": "Administrator",
  "Propietario": "Owner",
  "Admin": "Admin",
  "Usuario": "User",
  "Descripción": "Description",
  "Subir archivo del programa (opcional si pones enlace)": "Upload program file (optional if URL is provided)",
  "O enlace externo / URL de descarga": "Or external download link / URL",
  "Subido por:": "Uploaded by:"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "+ Añadir Programa": "+ Ajouter un Programme",
  "Editar": "Modifier",
  "Borrar": "Supprimer",
  "Editar Programa": "Modifier le Programme",
  "Añadir Nuevo Programa": "Ajouter un Nouveau Programme",
  "Nombre del programa *": "Nom du programme *",
  "Categoría / Etiqueta": "Catégorie / Étiquette",
  "Visibilidad": "Visibilité",
  "Usuario (Todos)": "Utilisateur (Tous)",
  "Administrador": "Administrateur",
  "Propietario": "Propriétaire",
  "Admin": "Admin",
  "Usuario": "Utilisateur",
  "Descripción": "Description",
  "Subir archivo del programa (opcional si pones enlace)": "Téléverser le fichier du programme (facultatif si lien fourni)",
  "O enlace externo / URL de descarga": "Ou lien externe / URL de téléchargement",
  "Subido por:": "Ajouté par :"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Breve descripción de la herramienta...": "Brief description of the tool...",
  "Seleccionar archivo": "Choose file",
  "Ningún archivo seleccionado": "No file chosen"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Breve descripción de la herramienta...": "Brève description de l'outil...",
  "Seleccionar archivo": "Choisir un fichier",
  "Ningún archivo seleccionado": "Aucun fichier sélectionné"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Exportar Estadísticas (.html)": "Export Statistics (.html)"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Exportar Estadísticas (.html)": "Exporter les Statistiques (.html)"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Notificaciones": "Notifications",
  "Notificaciones (Telegram, Discord y Personalizado)": "Notifications (Telegram, Discord & Custom)",
  "Configura alertas automáticas al subir sniffs, finalizar parseos o detectar errores.": "Configure automatic alerts when uploading sniffs, finishing parses, or detecting errors.",
  "Eventos activos": "Active Events",
  "Subida de sniffs": "Sniff uploads",
  "Parseo completado": "Parse completed",
  "Errores de parseo": "Parse errors",
  "Limpieza de basura / duplicados": "Junk / duplicate cleanup",
  "Activado": "Enabled",
  "Probar Telegram": "Test Telegram",
  "Probar Discord": "Test Discord",
  "Webhook Personalizado": "Custom Webhook",
  "Probar Personalizado": "Test Custom",
  "Nombre del Bot": "Bot Name",
  "Método": "Method",
  "Cabeceras (JSON)": "Headers (JSON)"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Notificaciones": "Notifications",
  "Notificaciones (Telegram, Discord y Personalizado)": "Notifications (Telegram, Discord et Personnalisé)",
  "Configura alertas automáticas al subir sniffs, finalizar parseos o detectar errores.": "Configurez des alertes automatiques lors de l'envoi de sniffs, de la fin d'analyse ou d'erreurs.",
  "Eventos activos": "Événements actifs",
  "Subida de sniffs": "Envoi de sniffs",
  "Parseo completado": "Analyse terminée",
  "Errores de parseo": "Erreurs d'analyse",
  "Limpieza de basura / duplicados": "Nettoyage des doublons / inutiles",
  "Activado": "Activé",
  "Probar Telegram": "Tester Telegram",
  "Probar Discord": "Tester Discord",
  "Webhook Personalizado": "Webhook Personnalisé",
  "Probar Personalizado": "Tester Personnalisé",
  "Nombre del Bot": "Nom du Bot",
  "Método": "Méthode",
  "Cabeceras (JSON)": "En-têtes (JSON)"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Rutas y Rendimiento": "Paths & Performance"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Rutas y Rendimiento": "Chemins et Performances"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Notificar al subir un sniff": "Notify when a sniff is uploaded",
  "Parsear automáticamente al subir un sniff": "Automatically parse sniff on upload",
  "Notificar al iniciar el parseo": "Notify when sniff parsing starts",
  "Notificar al acabar el parseo (texto rico)": "Notify when sniff parsing finishes (rich text)",
  "Notificar si el parseo falla (con razón)": "Notify if parsing fails (with reason)"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Notificar al subir un sniff": "Notifier lors de l'envoi d'un sniff",
  "Parsear automáticamente al subir un sniff": "Analyser automatiquement à l'envoi d'un sniff",
  "Notificar al iniciar el parseo": "Notifier au début de l'analyse",
  "Notificar al acabar el parseo (texto rico)": "Notifier à la fin de l'analyse (texte riche)",
  "Notificar si el parseo falla (con razón)": "Notifier en cas d'échec de l'analyse (avec raison)"
});


window.WPP_I18N && window.WPP_I18N.registerLanguage("en", { label: "EN", name: "English" }, {
  "Abrir Ruta": "Open Path"
});
window.WPP_I18N && window.WPP_I18N.registerLanguage("fr", { label: "FR", name: "Français" }, {
  "Abrir Ruta": "Ouvrir le Chemin"
});

