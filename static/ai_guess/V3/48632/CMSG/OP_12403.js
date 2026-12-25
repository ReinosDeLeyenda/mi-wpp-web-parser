window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12403", {
  opcode: "OP_12403",
  guessedName: "CMSG_EMPTY_REQUEST_3073",
  parse(bytes) {
    if (bytes.length !== 0) return null;
    return {
      title: "CMSG_EMPTY_REQUEST_3073 [12403 / 0x3073] (V3 / Build 48632)",
      consumed: "0 / 0 bytes",
      fields: [["Payload", "(Empty CMSG packet)"]]
    };
  }
});