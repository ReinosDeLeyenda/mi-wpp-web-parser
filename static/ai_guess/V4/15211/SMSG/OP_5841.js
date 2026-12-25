window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5841", {
  opcode: "OP_5841",
  parse(bytes) {
    if (bytes.length < 3) return null;
    return {
      title: "SMSG_PHASE_SHIFT_CHANGE [5841 / 0x16D1] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags (3B)", `${bytes[0]} ${bytes[1]} ${bytes[2]}`]
      ]
    };
  }
});