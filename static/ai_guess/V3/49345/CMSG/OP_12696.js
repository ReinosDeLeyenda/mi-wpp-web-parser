window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12696", {
  opcode: "OP_12696",
  parse(bytes) {
    return {
      title: "CMSG_REQUEST_RAID_INFO [12696 / 0x3198] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", "Empty (0 bytes)"]]
    };
  }
});