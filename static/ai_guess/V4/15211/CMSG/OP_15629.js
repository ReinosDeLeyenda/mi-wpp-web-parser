window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_15629", {
  opcode: "OP_15629",
  parse(bytes) {
    return {
      title: "CMSG_CALENDAR_GET_NUM_PENDING [15629 / 0x3D0D] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", "Empty (0 bytes)"]]
    };
  }
});