window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10178", {
  opcode: "OP_10178",
  guessedName: "SMSG_EMPTY_NOTIFY_27C2",
  parse(bytes) {
    if (bytes.length !== 0) return null;
    const hex = bytes.length ? Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") : "(Empty payload)";
    return {
      title: "SMSG_EMPTY_NOTIFY_27C2 [10178 / 0x27C2] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", hex]]
    };
  }
});