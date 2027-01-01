window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_847", {
  opcode: "OP_847",
  guessedName: "CMSG_GROUP_RAID_CONVERT",
  parse(bytes) {
    return {
      title: "CMSG_GROUP_RAID_CONVERT [847 / 0x034F] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_GROUP_RAID_CONVERT"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
