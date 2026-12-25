window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12666", {
  opcode: "OP_12666",
  guessedName: "CMSG_EMPTY_REQUEST_317A",
  parse(bytes) {
    if (bytes.length !== 0) return null;
    return {
      title: "CMSG_EMPTY_REQUEST_317A [12666 / 0x317A] (V3 / Build 48632)",
      consumed: "0 / 0 bytes",
      fields: [["Payload", "(Empty CMSG packet)"]]
    };
  }
});