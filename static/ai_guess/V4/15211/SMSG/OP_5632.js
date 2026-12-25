window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5632", {
  opcode: "OP_5632",
  parse(bytes) {
    if (bytes.length < 3) return null;
    return {
      title: "SMSG_TALENTS_INFO [5632 / 0x1600] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Flags", `${bytes[0]} ${bytes[1]} ${bytes[2]}`],
        ["Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});