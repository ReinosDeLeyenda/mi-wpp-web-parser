window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10074", {
  opcode: "OP_10074",
  parse(bytes) {
    if (bytes.length < 14) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const player = readPackedGuid128(bytes, 3);
    return {
      title: "SMSG_AURA_DURATION_UPDATE [10074 / 0x275A] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Player GUID", player ? player.formatted : "Unknown"],
        ["Spell / Aura ID", `${readU32(bytes, bytes.length - 6)}`]
      ]
    };
  }
});