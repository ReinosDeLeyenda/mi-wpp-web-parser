window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_62845", {
  opcode: "OP_62845",
  guessedName: "SMSG_MEETINGSTONE_IN_PROGRESS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_MEETINGSTONE_IN_PROGRESS [62845 / 0xF57D] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
