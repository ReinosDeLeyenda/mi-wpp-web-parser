window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_13625", {
  opcode: "OP_13625",
  parse(bytes) {
    return {
      title: "CMSG_REQUEST_PVP_REWARDS [13625 / 0x3539] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", "Empty (0 bytes)"]]
    };
  }
});