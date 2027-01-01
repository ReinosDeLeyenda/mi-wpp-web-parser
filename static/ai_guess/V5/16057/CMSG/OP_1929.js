window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1929", {
  opcode: "OP_1929",
  guessedName: "CMSG_ADDON_REGISTERED_PREFIXES",
  parse(bytes) {
    return {
      title: "CMSG_ADDON_REGISTERED_PREFIXES [1929 / 0x0789] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_ADDON_REGISTERED_PREFIXES"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
