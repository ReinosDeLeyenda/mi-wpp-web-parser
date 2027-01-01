window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1409", {
  opcode: "OP_1409",
  guessedName: "CMSG_CHAT_CHANNEL_OWNER",
  parse(bytes) {
    return {
      title: "CMSG_CHAT_CHANNEL_OWNER [1409 / 0x0581] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_CHAT_CHANNEL_OWNER"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
