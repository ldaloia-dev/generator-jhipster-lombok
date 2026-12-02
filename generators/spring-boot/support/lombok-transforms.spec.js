import { describe, expect, it } from 'vitest';

import { replaceConstructorWithRequiredArgsConstructor, replaceLoggerWithSlf4j } from './lombok-transforms.js';

const service = `package com.mycompany.myapp.service;

import com.mycompany.myapp.repository.PostRepository;
import com.mycompany.myapp.service.mapper.PostMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class PostService {

    private static final Logger LOG = LoggerFactory.getLogger(PostService.class);

    private final PostRepository postRepository;

    private final PostMapper postMapper;

    public PostService(
        PostRepository postRepository,
        PostMapper postMapper
    ) {
        this.postRepository = postRepository;
        this.postMapper = postMapper;
    }

    public void save() {
        LOG.debug("Request to save Post");
    }
}
`;

describe('lombok transforms', () => {
  describe('replaceLoggerWithSlf4j', () => {
    const result = replaceLoggerWithSlf4j(service, 'PostService');

    it('should replace the logger field with @Slf4j', () => {
      expect(result).not.toContain('LoggerFactory');
      expect(result).not.toContain('import org.slf4j.Logger;');
      expect(result).toContain('import lombok.extern.slf4j.Slf4j;');
      expect(result).toContain('@Service\n@Slf4j\npublic class PostService {');
    });

    it('should keep the code using LOG', () => {
      expect(result).toContain('LOG.debug("Request to save Post");');
    });

    it('should not change a class without the JHipster logger', () => {
      const content = service.replace(/.*LoggerFactory.getLogger.*\n/, '');
      expect(replaceLoggerWithSlf4j(content, 'PostService')).toBe(content);
    });

    it('should keep the slf4j imports still in use', () => {
      const content = service.replace('public void save() {', 'public void save(Logger other) {');
      expect(replaceLoggerWithSlf4j(content, 'PostService')).toContain('import org.slf4j.Logger;');
    });
  });

  describe('replaceConstructorWithRequiredArgsConstructor', () => {
    const result = replaceConstructorWithRequiredArgsConstructor(service, 'PostService');

    it('should replace the injection constructor with @RequiredArgsConstructor', () => {
      expect(result).not.toContain('public PostService(');
      expect(result).toContain('import lombok.RequiredArgsConstructor;');
      expect(result).toContain('@Service\n@RequiredArgsConstructor\npublic class PostService {');
      expect(result).toContain('private final PostMapper postMapper;');
    });

    it('should not change a constructor with logic', () => {
      const content = service.replace('this.postMapper = postMapper;', 'this.postMapper = postMapper;\n        init();');
      expect(replaceConstructorWithRequiredArgsConstructor(content, 'PostService')).toBe(content);
    });

    it('should not change a constructor not matching the final fields', () => {
      const content = service.replace('this.postMapper = postMapper;', 'this.postMapper = null;');
      expect(replaceConstructorWithRequiredArgsConstructor(content, 'PostService')).toBe(content);
    });

    it('should not change a class with extra final fields', () => {
      const content = service.replace(
        'private final PostMapper postMapper;',
        'private final PostMapper postMapper;\n\n    private final Clock clock;',
      );
      expect(replaceConstructorWithRequiredArgsConstructor(content, 'PostService')).toBe(content);
    });

    it('should combine with replaceLoggerWithSlf4j', () => {
      const combined = replaceConstructorWithRequiredArgsConstructor(replaceLoggerWithSlf4j(service, 'PostService'), 'PostService');
      expect(combined).toContain('@Slf4j');
      expect(combined).toContain('@RequiredArgsConstructor');
      expect(combined).not.toContain('public PostService(');
    });
  });
});
