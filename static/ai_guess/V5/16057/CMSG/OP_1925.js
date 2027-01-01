window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1925", {
  opcode: "OP_1925",
  guessedName: "CMSG_CHAT_CHANNEL_MUTE",
  parse(bytes) {
    return {
      title: "CMSG_CHAT_CHANNEL_MUTE [1925 / 0x0785] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_CHAT_CHANNEL_MUTE"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
