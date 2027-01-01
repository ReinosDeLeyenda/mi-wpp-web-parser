window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3407", {
  opcode: "OP_3407",
  guessedName: "CMSG_NEXT_CINEMATIC_CAMERA",
  parse(bytes) {
    return {
      title: "CMSG_NEXT_CINEMATIC_CAMERA [3407 / 0x0D4F] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_NEXT_CINEMATIC_CAMERA"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
