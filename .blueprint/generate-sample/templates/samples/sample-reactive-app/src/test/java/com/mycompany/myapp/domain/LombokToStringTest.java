package com.mycompany.myapp.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

import java.util.List;
import org.junit.jupiter.api.Test;

/**
 * Added by the generator-jhipster-lombok samples: verifies that Lombok's toString does not traverse relationships.
 */
class LombokToStringTest {

    @Test
    void toStringShouldNotTraverseRelationships() {
        Author author = new Author().name("author");
        // no Blog-Author one-to-one in the reactive sample: JHipster generates an invalid "blog-is-null" query for it
        Blog blog = new Blog().name("blog").handle("handle");
        Post post = new Post().title("title").author(author);
        blog.addPost(post);
        Tag tag = new Tag().name("tag");
        // non-owner side helpers maintain the owner side
        tag.addEntry(post);

        // back references are maintained
        assertThat(post.getBlog()).isSameAs(blog);
        assertThat(post.getTags()).containsExactly(tag);

        for (Object entity : List.of(author, blog, post, tag)) {
            String value = assertDoesNotThrow(entity::toString);
            assertThat(value).doesNotContain("author=", "blog=", "posts=", "tags=", "entries=", "parent=");
        }
        assertThat(post.toString()).contains("title=title");
        assertThat(blog.toString()).contains("name=blog", "handle=handle");
    }
}
