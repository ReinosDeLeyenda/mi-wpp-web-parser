window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10173", {
  opcode: "OP_10173",
  guessedName: "SMSG_SERVER_FLAG_27BD",
  parse(bytes) {
    if (bytes.length !== 1) return null;
    const hex = bytes.length ? Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") : "(Empty payload)";
    return {
      title: "SMSG_SERVER_FLAG_27BD [10173 / 0x27BD] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", hex]]
    };
  }
});