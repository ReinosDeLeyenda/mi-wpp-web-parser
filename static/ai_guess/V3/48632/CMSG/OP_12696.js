window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12696", {
  opcode: "OP_12696",
  guessedName: "CMSG_EMPTY_REQUEST_3198",
  parse(bytes) {
    if (bytes.length !== 0) return null;
    return {
      title: "CMSG_EMPTY_REQUEST_3198 [12696 / 0x3198] (V3 / Build 48632)",
      consumed: "0 / 0 bytes",
      fields: [["Payload", "(Empty CMSG packet)"]]
    };
  }
});