window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_12315", {
  opcode: "OP_12315",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const first = readSmartGuid(bytes, 5);
    return {
      title: "SMSG_QUERY_PLAYER_NAMES_RESPONSE [12315 / 0x301B] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Result Count", `${readU32(bytes, 0)}`],
        ["First PlayerGUID", first ? first.formatted : "Unknown"]
      ]
    };
  }
});