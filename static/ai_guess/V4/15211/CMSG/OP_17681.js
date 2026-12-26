window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17681", {
  opcode: "OP_17681",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const castCount = bytes[0];
    const spellId = readU32(bytes, 1);
    const fields = [
      ["Cast Count", `${castCount} (0x${castCount.toString(16).toUpperCase().padStart(2, "0")})`],
      ["Spell ID", `${spellId}`]
    ];
    return {
      title: "CMSG_CANCEL_CAST [17681 / 0x4511] (V4 / Build 15211)",
      consumed: `5 / ${bytes.length} bytes`,
      fields
    };
  }
});
