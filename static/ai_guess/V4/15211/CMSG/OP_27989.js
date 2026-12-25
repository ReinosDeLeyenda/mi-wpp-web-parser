window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_27989", {
  opcode: "OP_27989",
  parse(bytes) {
    return {
      title: "CMSG_REQUEST_RAID_INFO [27989 / 0x6D55] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", "Empty (0 bytes)"]]
    };
  }
});