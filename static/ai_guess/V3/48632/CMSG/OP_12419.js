window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12419", {
  opcode: "OP_12419",
  guessedName: "CMSG_EMPTY_REQUEST_3083",
  parse(bytes) {
    if (bytes.length !== 0) return null;
    return {
      title: "CMSG_EMPTY_REQUEST_3083 [12419 / 0x3083] (V3 / Build 48632)",
      consumed: "0 / 0 bytes",
      fields: [["Payload", "(Empty CMSG packet)"]]
    };
  }
});