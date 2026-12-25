window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10552", {
  opcode: "OP_10552",
  guessedName: "SMSG_CALENDAR_SEND_CALENDAR",
  parse(bytes) {
    if (bytes.length < 32) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_CALENDAR_SEND_CALENDAR [10552 / 0x2938] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Event / Instance ID (offset 24)", `${readU32(bytes, 24)}`],
        ["Duration / Param (offset 28)", `${readU32(bytes, 28)}`]
      ]
    };
  }
});