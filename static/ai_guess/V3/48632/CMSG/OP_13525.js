window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13525", {
  opcode: "OP_13525",
  guessedName: "CMSG_EMPTY_REQUEST_34D5",
  parse(bytes) {
    if (bytes.length !== 0) return null;
    return {
      title: "CMSG_EMPTY_REQUEST_34D5 [13525 / 0x34D5] (V3 / Build 48632)",
      consumed: "0 / 0 bytes",
      fields: [["Payload", "(Empty CMSG packet)"]]
    };
  }
});