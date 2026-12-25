window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5217", {
  opcode: "OP_5217",
  parse(bytes) {
    if (bytes.length < 3) return null;
    return {
      title: "SMSG_TALENT_UPDATE_FLAGS [5217 / 0x1461] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags (3B)", `${bytes[0]} ${bytes[1]} ${bytes[2]}`]
      ]
    };
  }
});