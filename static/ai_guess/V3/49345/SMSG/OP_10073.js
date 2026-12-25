window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10073", {
  opcode: "OP_10073",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_CORPSE_RECLAIM_DELAY [10073 / 0x2759] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Value / Float", `${readF32(bytes, 0).toFixed(2)} (0x${readU32(bytes, 0).toString(16).toUpperCase()})`],
        ["Param 2 (Uint32)", `${readU32(bytes, 4)}`]
      ]
    };
  }
});