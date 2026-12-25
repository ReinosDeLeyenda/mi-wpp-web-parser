window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10379", {
  opcode: "OP_10379",
  guessedName: "SMSG_LOGOUT_RESPONSE",
  parse(bytes) {
    if (bytes.length !== 4) return null;
    const hex = bytes.length ? Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") : "(Empty payload)";
    return {
      title: "SMSG_LOGOUT_RESPONSE [10379 / 0x288B] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", hex]]
    };
  }
});