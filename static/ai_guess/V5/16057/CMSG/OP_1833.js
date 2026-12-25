window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1833", {
  opcode: "OP_1833",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_TIME_SYNC_RESPONSE [1833 / 0x0729] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Sync Counter", `${readU32(bytes, 0)}`],
        ["Client Ticks", `${readU32(bytes, 4)}`]
      ]
    };
  }
});