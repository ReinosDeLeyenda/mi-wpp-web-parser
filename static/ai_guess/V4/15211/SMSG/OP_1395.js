window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1395", {
  opcode: "OP_1395",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const entries = Math.floor((bytes.length - 4) / 5);
    return {
      title: "SMSG_EQUIPMENT_SET_LIST [1395 / 0x0573] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Value", `${readU32(bytes, 0)}`],
        ["Slot Records (5B)", `${entries}`]
      ]
    };
  }
});