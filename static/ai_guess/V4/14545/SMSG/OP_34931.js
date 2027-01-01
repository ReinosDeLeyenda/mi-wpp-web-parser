window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_34931", {
  opcode: "OP_34931",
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
      title: "SMSG_VOICE_SET_TALKER_MUTED [34931 / 0x8873] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
