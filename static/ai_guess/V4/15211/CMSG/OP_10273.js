window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_10273", {
  opcode: "OP_10273",
  parse(bytes) {
    if (bytes.length < 11) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_CHANNEL_VOICE / QUERY [10273 / 0x2821] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Param 1 (Uint32)", `${readU32(bytes, 0)}`],
        ["Flag (Uint8)", `${bytes[4]}`],
        ["Float Value", `${readF32(bytes, 7).toFixed(4)}`]
      ]
    };
  }
});