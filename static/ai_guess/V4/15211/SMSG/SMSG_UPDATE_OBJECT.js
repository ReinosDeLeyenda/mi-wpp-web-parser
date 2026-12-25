window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "SMSG_UPDATE_OBJECT", {
  opcode: "SMSG_UPDATE_OBJECT",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU16, readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_UPDATE_OBJECT [0x0D63] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Map ID", `${readU16(bytes, 0)}`],
        ["Update Blocks Count", `${readU32(bytes, 2)}`],
        ["Total Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});