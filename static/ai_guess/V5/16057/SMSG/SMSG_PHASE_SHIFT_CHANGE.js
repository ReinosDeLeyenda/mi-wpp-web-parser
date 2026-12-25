window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_PHASE_SHIFT_CHANGE", {
  opcode: "SMSG_PHASE_SHIFT_CHANGE",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const inactiveBytes = readU32(bytes, 0);
    const fU32 = readU32(bytes, bytes.length - 4);
    const g = bytes.length >= 12 ? readPackedGuid(bytes, bytes.length - 10) : null;
    return {
      title: "SMSG_PHASE_SHIFT_CHANGE [0x0A93] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Inactive Terrain Swap Count", `${inactiveBytes / 2}`],
        ["Player GUID", g ? g.formatted : "Unknown"],
        ["Trailing Footer (Uint32)", `${fU32} (0x${fU32.toString(16).toUpperCase().padStart(8, "0")})`]
      ]
    };
  }
});