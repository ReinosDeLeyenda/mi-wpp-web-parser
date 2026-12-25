window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "MSG_MOVE_HEARTBEAT", {
  opcode: "MSG_MOVE_HEARTBEAT",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "MSG_MOVE_HEARTBEAT [0x2B81] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Position (X, Y, Z)", `${readF32(bytes, 0).toFixed(3)}, ${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 8).toFixed(3)}`],
        ["Movement Flags", `0x${readU32(bytes, 12).toString(16).toUpperCase()}`]
      ]
    };
  }
});