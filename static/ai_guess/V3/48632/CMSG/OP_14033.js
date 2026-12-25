window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14033", {
  opcode: "OP_14033",
  guessedName: "CMSG_EMPTY_REQUEST_36D1",
  parse(bytes) {
    if (bytes.length !== 0) return null;
    return {
      title: "CMSG_EMPTY_REQUEST_36D1 [14033 / 0x36D1] (V3 / Build 48632)",
      consumed: "0 / 0 bytes",
      fields: [["Payload", "(Empty CMSG packet)"]]
    };
  }
});