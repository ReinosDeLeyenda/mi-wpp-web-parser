window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10289", {
  opcode: "OP_10289",
  guessedName: "SMSG_FEATURE_STATUS_FLAG",
  parse(bytes) {
    if (bytes.length !== 1) return null;
    const hex = bytes.length ? Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") : "(Empty payload)";
    return {
      title: "SMSG_FEATURE_STATUS_FLAG [10289 / 0x2831] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", hex]]
    };
  }
});