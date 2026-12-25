window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9765", {
  opcode: "OP_9765",
  guessedName: "SMSG_ATTACKER_STATE_UPDATE",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const attacker = readGuid128(bytes, 0);
    const damage = readU32(bytes, 18);
    return {
      title: "SMSG_ATTACKER_STATE_UPDATE [9765 / 0x2625] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Attacker GUID", attacker ? attacker.formatted : "Unknown"],
        ["Damage / Hit Value", `${damage}`]
      ]
    };
  }
});