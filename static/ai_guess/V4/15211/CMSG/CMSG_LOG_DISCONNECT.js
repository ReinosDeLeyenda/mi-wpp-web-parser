window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "CMSG_LOG_DISCONNECT", {
  opcode: "CMSG_LOG_DISCONNECT",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const reason = readU32(bytes, 0);
    const extraLen = bytes.length - 4;
    return {
      title: "CMSG_LOG_DISCONNECT [0x4019] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Disconnect Reason / Telemetry Size", `${reason}`],
        ["Encrypted Session Telemetry", `${extraLen} bytes`]
      ]
    };
  }
});