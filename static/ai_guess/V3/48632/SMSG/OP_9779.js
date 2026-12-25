window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9779", {
  opcode: "OP_9779",
  guessedName: "SMSG_SEND_KNOWN_SPELLS",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const player = readGuid128(bytes, 0);
    const spellCount = readU32(bytes, 13);
    return {
      title: "SMSG_SEND_KNOWN_SPELLS [9779 / 0x2633] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Player GUID", player ? player.formatted : "Unknown"],
        ["Known Spells Count", `${spellCount}`]
      ]
    };
  }
});