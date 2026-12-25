window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14140", {
  opcode: "OP_14140",
  guessedName: "CMSG_EMPTY_REQUEST_373C",
  parse(bytes) {
    if (bytes.length !== 0) return null;
    return {
      title: "CMSG_EMPTY_REQUEST_373C [14140 / 0x373C] (V3 / Build 48632)",
      consumed: "0 / 0 bytes",
      fields: [["Payload", "(Empty CMSG packet)"]]
    };
  }
});