window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13980", {
  opcode: "OP_13980",
  guessedName: "CMSG_EMPTY_13980",
  parse(bytes) {
    return {
      title: "CMSG_EMPTY_13980 [13980 / 0x369C] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", "Empty Packet (0 bytes)"]]
    };
  }
});