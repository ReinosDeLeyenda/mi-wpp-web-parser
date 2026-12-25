window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9907", {
  opcode: "OP_9907",
  parse(bytes) {
    if (bytes.length < 9) return null;
    const { readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readSmartGuid(bytes, 0);
    return {
      title: "SMSG_CLEAR_TARGET [9907 / 0x26B3] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["TargetGUID", guid ? guid.formatted : "Unknown"]]
    };
  }
});