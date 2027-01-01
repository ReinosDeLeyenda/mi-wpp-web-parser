window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_58340", {
  opcode: "OP_58340",
  guessedName: "SMSG_VOICE_SET_TALKER_MUTED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_VOICE_SET_TALKER_MUTED [58340 / 0xE3E4] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
