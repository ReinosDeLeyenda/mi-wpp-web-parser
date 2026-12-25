window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_8736", {
  opcode: "OP_8736",
  parse(bytes) {
    return {
      title: "CMSG_REQUEST_VEHICLE_EXIT [8736 / 0x2220] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", "Empty (0 bytes)"]]
    };
  }
});