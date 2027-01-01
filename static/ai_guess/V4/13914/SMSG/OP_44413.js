window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_44413", {
  opcode: "OP_44413",
  guessedName: "SMSG_MEETINGSTONE_IN_PROGRESS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_MEETINGSTONE_IN_PROGRESS [44413 / 0xAD7D] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
