window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_29965", {
  opcode: "OP_29965",
  parse(bytes) {
    if (bytes.length < 3) return null;
    return {
      title: "CMSG_WORLD_STATE_UI_TIMER_UPDATE [29965 / 0x750D] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags (3B)", `${bytes[0]} ${bytes[1]} ${bytes[2]}`]
      ]
    };
  }
});