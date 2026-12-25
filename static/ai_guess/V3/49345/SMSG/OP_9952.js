window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9952", {
  opcode: "OP_9952",
  parse(bytes) {
    if (bytes.length < 9) return null;
    const { readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readSmartGuid(bytes, 0);
    return {
      title: "SMSG_CANCEL_COMBAT [9952 / 0x26E0] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["UnitGUID", guid ? guid.formatted : "Unknown"]]
    };
  }
});