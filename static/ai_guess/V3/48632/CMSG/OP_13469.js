window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13469", {
  opcode: "OP_13469",
  guessedName: "CMSG_EMPTY_13469",
  parse(bytes) {
    return {
      title: "CMSG_EMPTY_13469 [13469 / 0x349D] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", "Empty Packet (0 bytes)"]]
    };
  }
});