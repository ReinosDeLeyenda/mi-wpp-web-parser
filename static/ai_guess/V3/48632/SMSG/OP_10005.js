window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10005", {
  opcode: "OP_10005",
  guessedName: "SMSG_ATTACKER_STATE_UPDATE",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const attacker = readGuid128(bytes, 0);
    const target = attacker ? readGuid128(bytes, attacker.offset) : null;
    return {
      title: "SMSG_ATTACKER_STATE_UPDATE [10005 / 0x2715] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Attacker GUID", attacker ? attacker.formatted : "Unknown"],
        ["Target GUID", target ? target.formatted : "Unknown"],
        ["Spell / Hit Val", `${readU32(bytes, bytes.length - 8)}`]
      ]
    };
  }
});